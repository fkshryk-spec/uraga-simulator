// The polar viewer re-centres its metre plane every frame. Keep the detailed
// shoreline, roofs and landmark coordinates in the native Tokyo Bay frame.
import * as T from 'three';
import {makeShore} from './city.js';
import {bayLandmarks} from './bay-landmarks.js';
import {project} from './coordinates.js';

export function yokohamaCrop({positions:p,indices:f}){
  const positions=[],indices=[],lookup=new Map();
  for(let i=0;i<f.length;i+=3){
    const a=3*f[i];
    if(p[a]<-13800||p[a]>-4100||p[a+2]<-27500||p[a+2]>-16200)continue;
    for(let k=i;k<i+3;k++){
      const j=3*f[k];
      if(!lookup.has(j)){
        lookup.set(j,positions.length/3);
        positions.push(p[j],2.1+Math.max(0,p[j+1]),p[j+2]);
      }
      indices.push(lookup.get(j));
    }
  }
  return {positions,indices};
}

export function roadstead(scene,terrain,decode){
  const root=new T.Group(),light={value:1};
  root.name='Yokohama';root.userData.daylight=light;
  root.userData.decodeLandmark=decode;
  let shore,icons;
  const sim={coast:{inland(x,z){return (root.userData.uragaCity?.terrainAt()?.(x,z)??2.1)>2.1;}}};
  function build(){
    const local=yokohamaCrop(terrain);
    scene.add(root);
    const g=new T.BufferGeometry(),rgb=[],c=new T.Color();
    for(let i=1;i<local.positions.length;i+=3){
      const y=local.positions[i];
      c.set(y<5?0x857f72:y<12?0x767963:0x466343).multiplyScalar(.90+.10*Math.cos(y*.32));
      rgb.push(c.r,c.g,c.b);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(local.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(local.indices);g.computeVertexNormals();
    const hill=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    hill.name='Yokohama • local relief';root.add(hill);
    // This mesh already has a sea-level datum and the 2.1 m display apron.
    shore=makeShore(root,local,true,true);
    icons=bayLandmarks(root,s=>s.x>=-13650&&s.x< -4200&&s.z< -18200&&s.z> -26400);
  }
  const update=(s,day,low)=>{
    const near=Math.abs(s.lon-139.65)<.165&&Math.abs(s.lat-35.453)<.116;
    if(!near&&!shore)return;
    if(!shore)build();
    if(!near&&!root.visible)return;
    root.visible=near;light.value=day;
    const p=project(s.lon,s.lat);
    root.scale.set(111195*Math.cos(s.lat*Math.PI/180)/91000,1,111195/111000);
    root.position.set(-p.x*root.scale.x,0,-p.z*root.scale.z);
    shore(p,false,0,low,near);
    icons(near?sim:{cover:true},{position:p},day,0,false,low);
  };
  update.dispose=()=>{if(shore)shore({x:0,z:0},false,0,true,false);};
  return update;
}
