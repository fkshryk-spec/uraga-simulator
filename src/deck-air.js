// X starboard, -Z towards the bow, metres above the displayed sea surface.
// Decorative display only. Angles and parking sites are schematic.
export const deckSpots={
  deckTechnician:[[12,-95,-123],[14,-96,130],[-22,-19,82],[-21,-16,115],[-14,32,76],[8,71,-101],[10,79,-121],[8,101,-44]],
  deckTractor:[[10,-91,-10],[-18,-23,31],[4,75,-39]],
  jetFold:[[19,-102,1],[21,-81,1],[21,-28,12],[-34,8,-9],[-30,30,-10],[-24,56,-4],[-15,149,-8]],
  jetOpen:[[-31,-37,-12],[-20,110,-16,20.08]],
  podFold:[[22,-49,8,20.08],[-34,-13,-6],[-18,130,-11]],
  podOpen:[[21,-7,5,20.08]],
  domeOpen:[[3,-121,0]],
  domeFold:[[21,83,5,20.08]],
  rotorOpen:[[19,106,6]],
  rotorFold:[[20,129,11],[14,129,11]]
};

export function airGroup(T,library,owner){
  const node=new T.Group(),mat=new T.Matrix4();
  node.name='Deck display';
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const [name,spots] of Object.entries(deckSpots)){
    const g=library.get(name);
    if(!g)continue;
    const group=new T.InstancedMesh(g,paint,spots.length);
    group.name=name;
    group.castShadow=owner.castShadow;
    group.receiveShadow=owner.receiveShadow;
    spots.forEach(([x,z,angle,y=20.015],i)=>{
      mat.makeRotationY(angle*Math.PI/180).setPosition(x,y,z);
      group.setMatrixAt(i,mat);
    });
    node.add(group);
  }
  node.userData.release=()=>{
    for(const batch of node.children)batch.dispose();
    paint.dispose();node.removeFromParent();
  };
  return node;
}
