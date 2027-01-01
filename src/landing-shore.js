// Estimated training beach, not a surveyed landing place. Stay within
// a few metres of the collision edge. No change to the navigation mask.
export function addPracticeBeach(T,group,project){
  const origin=project(139.255024,34.386),v=[],c=[],indices=[];
  const colour=new T.Color(),ramp=[[-5.2,-.85,0x685c47],[-2.1,.16,0x95876c],[0,2.22,0xc6b18c],[9,2.45,0xd9c8a7],[23,1.83,0xb0ad78]];
  for(let i=0;i<=120;i++){
    const along=i*3-180;
    for(let j=0;j<ramp.length;j++){
      const [run,height,tint]=ramp[j],jitter=Math.sin(i*11.2+j*9.4)*.07;
      const across=run+(j===1?1.7*Math.sin(i*.35):0);
      v.push(origin.x+across*.99588+along*.0907,height+jitter,origin.z+across*.0907-along*.99588);
      colour.set(tint).multiplyScalar(.98+jitter);c.push(colour.r,colour.g,colour.b);
      const n=v.length/3-1,k=ramp.length;
      if(i&&j)indices.push(n-k-1,n-k,n,n-k-1,n,n-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(indices);g.computeVertexNormals();
  const strand=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  strand.name='training-shore';group.add(strand);
}
