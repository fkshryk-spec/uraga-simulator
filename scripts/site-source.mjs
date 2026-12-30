// Node 24 • node scripts/site-source.mjs scratch.json
// Read the same local-space coordinates as the map, never the global
// float positions or night lamps. Static geometry only.
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import {siteArea} from '../src/site-forms.js';
import {bayIcons,bayBridges,bayStacks,approaches} from '../src/bay-landmarks-data.js';

const expose={
  'bay-landmarks.js':'atSite,partBuilder,bridge,roadway,icon,stack',
  'kanmon-transits.js':'tower',
  'kanmon-city.js':'yume,retro,karato,aquarium'
};
const hook=registerHooks({
  resolve(id,ctx,next){
    return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
  },
  load(url,ctx,next){
    const mod=next(url,ctx),names=expose[url.split('/').at(-1)];
    if(names)mod.source=mod.source+'\nexport {'+names+'};';
    return mod;
  }
});
const bay=await import('../src/bay-landmarks.js');
const {tower,kanmonTransits}=await import('../src/kanmon-transits.js');
const city=await import('../src/kanmon-city.js');
const {makeKure}=await import('../src/kure.js');
const {addHaneda}=await import('../src/haneda.js');
hook.deregister();

const out={tokyo:{},yokohama:{},chiba:{},uraga:{},haneda:{},gantry:{},kanmon:{},kure:{}};
function save(group,key,objects,info={}){
  const xyz=[],rgb=[],faces=[];
  const at=new T.Vector3(),color=new T.Color(),mat=new T.Matrix4();
  for(const o of objects){
    if(!o.isMesh)continue;
    const g=o.geometry,p=g.attributes.position,t=g.attributes.color;
    o.updateMatrix();
    for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
      const offset=xyz.length/3;
      if(o.isInstancedMesh){
        o.getMatrixAt(j,mat);
        o.getColorAt(j,color);
      }else{
        mat.copy(o.matrix);
        color.copy(o.material?.color||new T.Color());
      }
      for(let i=0;i<p.count;i++){
        at.fromBufferAttribute(p,i).applyMatrix4(mat);
        xyz.push(...at.toArray().map(n=>+n.toFixed(5)));
        rgb.push(...[color.r*(t?t.getX(i):1),color.g*(t?t.getY(i):1),color.b*(t?t.getZ(i):1)].map(n=>+n.toFixed(6)));
      }
      if(g.index)for(const i of g.index.array)faces.push(i+offset);
      else for(let i=0;i<p.count;i++)faces.push(i+offset);
    }
  }
  if(!faces.length)throw Error('No geometry '+key);
  out[group][key]={xyz,rgb,faces,...info};
}
for(const [i,pair] of kanmonTransits.entries()){
  for(const [k,m] of [pair.front,pair.rear].entries()){
    // Model local z faces seaward and vertical zero is published light level.
    save('kanmon','Lead'+(i*2+k),[tower(m.height,pair.id,k===1)],{height:m.height});
  }
}
for(const key of ['yume','retro','karato','aquarium'])
  save('kanmon',key,[new T.Mesh(city[key]())]);
const scene=new T.Scene();scene.userData.kureGround=()=>2;
const kure=makeKure(scene);
for(const [i,key] of ['Hall','Pier0','Pier1','Crane','Roof'].entries()){
  const o=kure.children[[0,1,2,3,8][i]];
  save('kure',key,[new T.Mesh(o.geometry)]);
}
for(const [type,rows] of [['bridge',bayBridges],['icon',bayIcons],['stack',bayStacks]]){
  for(const [i,row] of rows.entries()){
    const group=new T.Group(),d=bay.partBuilder(group,new T.MeshLambertMaterial()),site=bay.atSite(type,row,0);
    bay[type](d,row,site);
    if(type==='bridge')for(const axis of approaches[row[1]])bay.roadway(d,site,axis,row[1]==='truss'?24:28,108);
    d.finish();
    save(siteArea(type,row),type+i,group.children,{kind:row[1],height:type==='stack'?row[3]:row[5],span:row[6],soffit:row[8]});
  }
}
const ramp=new T.Group();
addHaneda(T,ramp,project);
const hub=project(139.785,35.55),towerPos=project(139.784,35.5539);
save('haneda','Airport',ramp.children[0].children,{cx:towerPos.x-hub.x,cz:towerPos.z-hub.z});
for(let i=0;i<3;i++){
  const group=new T.Group(),assembly=bay.partBuilder(group,new T.MeshLambertMaterial());
  assembly.gantry(0,0,i);assembly.finish();
  save('gantry','Gantry'+i,group.children,{raised:i===1});
}
for(const [area,objects] of Object.entries(out))console.log(area,Object.keys(objects).length,'meshes,',
  Object.values(objects).reduce((v,o)=>v+o.faces.length/3,0),'triangles');
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(out));
