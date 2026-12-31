// Shodoshima visual references in metres. SHODO-SIGHTS.md documents extent and accuracy.
// This layer is intentionally independent of soundings, land collision and sailing rules.
import {shadeCrown} from './tree-crowns.js';
export const sights={
  angel:[134.188385,34.477031],maze:[134.186840,34.483752],
  olive:[134.272542,34.471494],gorge:[134.298978,34.513523],
  soy:[134.319320,34.467186],film:[134.285760,34.445618]
};
const rad=Math.PI/180;
export function sandLevel(state){
  if(state.tide==='high')return 1.15;
  if(state.tide==='low')return -1.15;
  return Math.max(-1.15,Math.min(1.15,state.sandOffset??state.offset??0));
}
function layers(){
  const groups=[];
  const at=(part,place,range,rows)=>groups.push({part,place,range,rows});
  for(const part of ['Tombolo','Yoshima','Shore'])at(part,'angel',8000,[[0,0]]);
  at('Temple','maze',7500,[[0,0]]);
  at('Windmill','olive',7400,[[0,0,-18]]);
  at('Movie','film',6100,[[0,0]]);
  // Offset, skewed rows leave irregular gaps between the roofs. The small
  // repetitive details share one vertex buffer and one draw call per variant.
  for(let k=0;k<3;k++){
    const cottages=[];
    for(let j=-3;j<=3;j++)for(let i=-3;i<=2;i++){
      if((i+2*j+12)%3!==k||Math.hypot(i*34,j*21)<29)continue;
      cottages.push([i*31+j*11,j*21-i*8,((i+j)%2?73:9)+6*k,.85+((i*j+12)%5)*.06]);
    }
    at('Street'+k,'maze',5100,cottages);
    at('Store'+k,'soy',7200,[[0,-71+34*k,-1],[-83,-65+35*k,1], [60,-32+31*k,4,.85]]);
  }
  for(let k=0;k<4;k++){
    const trees=[];
    for(let i=-10;i<=10;i++)for(let j=-5;j<=6;j++){
      if((i*7+j+90)%4!==k||Math.hypot(i,j)<3.3)continue;
      trees.push([9*i+2*j+1.3*Math.cos(i*73+j),9*j-2*i+.8*Math.sin(i-j*113),13*i+23*j,.93+.16*Math.cos(i*21-j)]);
    }
    at('Olive'+k,'olive',3700,trees);
    const spurs=[];
    for(let j=0;j<5;j++){
      const i=k+4*j,west=i%2===0;
      spurs.push([(west?-1:1)*(105+43*Math.cos(i*1.1))+(i-9)*12,-183+(i>>1)*49,west?14:-15,.67+.24*Math.sin(i*.83)]);
    }
    at('Ridge'+k,'gorge',19000,spurs);
  }
  return groups;
}
export async function shodoSights(T,{scene,decode,readPack}){
  const decoded=await decode(SHODO_SIGHTS_GLB,readPack);
  const models=new Map(),material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const oliveShade=shadeCrown(material.clone());
  decoded.traverse(o=>{
    if(!o.isMesh)return;
    models.set(o.name,o.geometry);
    o.material.dispose();
  });
  const root=new T.Group(),dummy=new T.Object3D(),catalogue=layers();
  root.name='Shodoshima coastal views';root.visible=false;
  for(const g of catalogue){
    const geo=models.get(g.part);
    if(!geo?.attributes.color)throw Error('Shodoshima GLB: '+g.part);
    const o=g.rows.length===1?new T.Mesh(geo,material):new T.InstancedMesh(geo,material,g.rows.length);
    if(g.part.startsWith('Olive'))o.material=oliveShade;
    o.name=g.part;o.receiveShadow=true;o.visible=false;root.add(o);g.obj=o;
  }
  scene.add(root);
  let lastGround=-Infinity,lastSampler;
  function draw(s,time=0){
    root.visible=!!s;
    if(!s)return;
    const p=s.projection,origin=p(s.lon,s.lat),low=sandLevel(s);
    const off=s.offset??0,now=performance.now(),refresh=now-lastGround>720||lastSampler!==s.ground;
    if(refresh){lastGround=now;lastSampler=s.ground;}
    for(const {place,rows,range,obj,part} of catalogue){
      const {x,z}=p(...sights[place]),visible=Math.hypot(x-origin.x,z-origin.z)<=range;
      const update=refresh||!obj.visible;
      obj.visible=visible;
      if(!visible)continue;
      if(place==='angel'){
        obj.position.set(x,part==='Shore'?-off:-low,z);
        continue;
      }
      obj.position.set(x,(obj.userData.level??0)-off,z);
      if(!update)continue;
      if(!obj.isInstancedMesh){
        const surface=s.ground?.(x,z)??2.1;
        obj.rotation.y=(rows[0][2]??0)*rad;
        obj.position.y=surface-off;
        obj.userData.level=surface;
        continue;
      }
      rows.forEach(([u,v,angle=0,scale=1],i)=>{
        let level=s.ground?.(x+u,z+v)??2.1;
        // Skip unstreamed terrain rather than put inland rocks in the water.
        if(place==='gorge'&&level<80)level=-250;
        dummy.position.set(u,level,v);
        dummy.rotation.y=angle*rad;dummy.scale.setScalar(scale);
        dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);
      });
      obj.instanceMatrix.needsUpdate=true;obj.computeBoundingSphere();
    }
  }
  return {draw,dispose(){
    scene.remove(root);
    for(const child of root.children)if(child.isInstancedMesh)child.dispose();
    for(const g of models.values())g.dispose();
    material.dispose();oliveShade.dispose();
  }};
}
