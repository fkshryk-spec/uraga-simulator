import {shadeCrown} from './tree-crowns.js';
import {portForm} from './pier-parts.js';
import {sakuraSites,sakuraDistrict} from './sakura-grid.js';
export {sakuraSites};

// Centre lines estimated between the two landward edges of each existing
// OSM coastal polygon. The caps stay inside the collision outline.
const walls=[
  [[130.56845,31.59834],[130.56892,31.59991],7.8],
  [[130.57274,31.59785],[130.57289,31.59388],10],
  [[130.572705,31.59883],[130.57265,31.60015],10],
  [[130.57265,31.60015],[130.57220,31.60092],9.4],
  [[130.596645,31.59358],[130.596402,31.59265],3.6],
  [[130.596505,31.592988],[130.596985,31.592898],1.7]
];
function waterfrontParts(T,chart,land,templates,material,occupied){
  const root=new T.Group(),part=new T.Object3D(),color=new T.Color(),batches=new Map();
  function add(name,x,y,z,w,h,d,angle,tint){
    const batch=batches.get(name)??[];
    part.position.set(x,y,z);part.scale.set(w,h,d);
    part.rotation.set(0,angle,0);part.updateMatrix();
    batch.push([part.matrix.clone(),tint]);
    batches.set(name,batch);
  }
  for(const [lon,lat,w,d,h,bearing] of chart.buildings??[]){
    const {x,z}=chart.toLocal(lon,lat);
    if(!occupied?.(x,z))continue;
    const width=Math.max(w,d),depth=Math.min(w,d);
    const seed=Math.floor(Math.abs(Math.sin(x*.291+z*.172))*953377);
    const name=h<5?'BayHouse'+(width>24?2:seed%4):'BayBlock'+(h<8?0:h<12?1:h<18?2:3);
    const angle=(90-bearing+(w<d?90:0)+(seed%3===1?180:0))*Math.PI/180;
    const tint=[0xfff6ed,0xd3d8d9,0xdad3c3,0xf6e2c7,0xebedeb,0xdcdbe6,0xf4f4ff][seed%7];
    add(name,x,land.ground(x,z),z,width/20,h/10,depth/10,angle,tint);
  }
  for(const [a,b,width] of walls){
    const start=chart.toLocal(...a),end=chart.toLocal(...b);
    const dx=end.x-start.x,dz=end.z-start.z;
    const d=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx);
    const n=Math.ceil(d/14);
    for(let j=0;j<n;j++){
      const f=(j+.5)/n;
      add('BayCaisson',start.x+f*dx,0,start.z+f*dz,d/n/14,1,width/8,angle,[0xfffdf6,0xe3e8e6,0xfefefe][j%3]);
    }
  }
  for(const [name,rows] of batches){
    const geometry=templates.getObjectByName(name).geometry.clone();
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));});
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.name=name;mesh.layers.enable(12);
    root.add(mesh);
  }
  return root;
}
function paving(T,chart,land){
  const slabs=[],part=new T.Object3D();
  const push=(x,y,z,w,h,d,angle,slope,color)=>{
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.set(0,angle,slope,'YXZ');
    part.updateMatrix();
    slabs.push([part.matrix.clone(),color]);
  };
  for(const [i,roads] of (chart.sakuraRoads??[]).entries()){
    const site=sakuraSites[i],centre=chart.toLocal(site.lon,site.lat);
    for(const [j,row] of roads.entries()){
      const width=row[0];
      for(let k=1;k<row.length-2;k+=2){
        const sx=centre.x+row[k],sz=centre.z+row[k+1],dx=row[k+2]-row[k],dz=row[k+3]-row[k+1];
        const d=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx);
        if(d<.5)continue;
        const n=Math.ceil(d/19);
        let y0=land.ground(sx,sz);
        for(let m=1;m<=n;m++){
          const f=(m-.5)/n,x=sx+f*dx,z=sz+f*dz;
          const y1=land.ground(sx+dx*m/n,sz+dz*m/n);
          const length=Math.hypot(d/n,y1-y0);
          const slope=Math.atan2(y1-y0,d/n);
          const y=(y0+y1)*.5+.16+.018*(j%5);
          y0=y1;
          if(Math.abs(slope)>.23)continue;
          push(x,y-.24,z,length+.27,.48,width,angle,slope,width>7?0x6d7174:0x878886);
          if(width>7&&length>=5)push(x,y+.031,z,length*.68,.052,.14,angle,slope,0xddd8c6);
        }
      }
    }
  }
  const mesh=new T.InstancedMesh(portForm(T,'Plate'),new T.MeshLambertMaterial({vertexColors:true}),slabs.length);
  mesh.name='Sakura roads and breakwaters';
  mesh.receiveShadow=true;mesh.layers.enable(12);
  const color=new T.Color();
  slabs.forEach(([matrix,rgb],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(rgb));});
  const group=new T.Group();
  group.add(mesh);
  const rows=[];
  for(const [i,trees] of (chart.sakuraTrees??[]).entries()){
    const site=sakuraSites[i],centre=chart.toLocal(site.lon,site.lat);
    for(const [u,v] of trees){
      const x=centre.x+u,z=centre.z+v,y=land.ground(x,z);
      const seed=Math.abs(Math.sin(u*.39+v*.63)*12597);
      rows.push({x,y,z,h:2.7+2.2*(seed%1),tint:[0x436240,0x5d763f,0x607f52,0x6f8849][Math.floor(seed)%4]});
    }
  }
  if(rows.length)for(const crown of [false,true]){
    const batch=new T.InstancedMesh(portForm(T,crown?'Canopy':'Post'),new T.MeshLambertMaterial({vertexColors:true}),rows.length);
    if(crown)shadeCrown(batch.material);
    batch.name=crown?'Sakura roadside crowns':'Sakura roadside trunks';
    rows.forEach(({x,y,z,h,tint},i)=>{
      if(crown){
        part.position.set(x,y+h,z);
        part.scale.set(.52*h,.58*h,.49*h);
      }else{
        part.position.set(x,y+.42*h,z);
        part.scale.set(.18,h,.18);
      }
      part.rotation.set(0,h,0);
      part.updateMatrix();
      batch.setMatrixAt(i,part.matrix);
      batch.setColorAt(i,color.setHex(crown?tint:0x644c37));
    });
    batch.layers.enable(12);
    group.add(batch);
  }
  return group;
}
export function sakuraPorts(T,{scene,readPack,decode,pack,material}){
  const lights=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  let pavement,revision,terrain,templates,occupied;
  let model,loading=false,disposed=false,failed=false,inRange=false;
  function release(group){
    if(!group)return;
    group.removeFromParent();
    group.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      o.geometry?.dispose();
      if(o.material&&o.material!==material&&o.material!==lights)o.material.dispose();
    });
  }
  async function load(chart){
    loading=true;
    try{
      const root=await decode(pack,readPack);
      if(disposed||!inRange){release(root);return;}
      const result=new T.Group();
      result.name='Sakura terminals';
      for(const {name,lon,lat,heading} of sakuraSites){
        const p=chart.toLocal(lon,lat),anchor=new T.Group();
        anchor.name=name+' landing';
        anchor.position.set(p.x,0,p.z);
        anchor.rotation.y=-heading*Math.PI/180;
        result.add(anchor);
        for(const o of [...root.children]){
          if(!o.name.startsWith(name))continue;
          o.traverse(child=>{
            if(!child.isMesh)return;
            child.material.dispose();
            child.material=child.name.endsWith('Light')?lights:material;
            child.layers.enable(12);
            child.castShadow=child.receiveShadow=true;
            if(!child.geometry.hasAttribute('normal'))child.geometry.computeVertexNormals();
          });
          anchor.add(o);
        }
      }
      templates=root;
      occupied=sakuraDistrict(chart);
      model=result;
      scene.add(result);
    }catch(e){
      failed=true;
      console.warn('Sakura terminals',e);
    }finally{loading=false;}
  }
  function clear(){
    if(terrain&&terrain.sakuraOccupied===occupied)delete terrain.sakuraOccupied;
    release(model);release(templates);
    model=pavement=terrain=templates=occupied=null;
  }
  return {
    update(chart,camera,day){
      inRange=!!chart&&sakuraSites.some(({lon,lat})=>{
        const p=chart.toLocal(lon,lat);
        return Math.hypot(p.x-camera.x,p.z-camera.z)<(inRange?6400:5200);
      });
      if(!inRange&&model)clear();
      const ground=scene.userData.coastalLand;
      if(inRange&&model&&ground?.ground&&(ground!==terrain||revision!==ground.reliefRevision)){
        release(pavement);
        pavement=paving(T,chart,ground);
        pavement.add(waterfrontParts(T,chart,ground,templates,material,occupied));
        model.add(pavement);
        if(terrain&&terrain.sakuraOccupied===occupied)delete terrain.sakuraOccupied;
        terrain=ground;
        ground.sakuraOccupied=occupied;
        revision=ground.reliefRevision;
      }
      if(inRange&&!loading&&!failed&&!disposed&&!model)load(chart);
      lights.emissive.setRGB(1-day,.77*(1-day),.46*(1-day));
      return loading;
    },
    dispose(){
      disposed=true;
      clear();
      lights.dispose();
    }
  };
}
