// Geographic anchors shared with the independent quay collision polygons.
// Blender origin is the first point of each face. X east, Z south, Y up.
import {shodoFaces,shodoLand} from './shodo-coast.js';

function apronDetail(key,project){
  const rim=shodoLand[key][0].map(p=>project(...p));
  const x0=Math.min(...rim.map(p=>p.x)),x1=Math.max(...rim.map(p=>p.x));
  const z0=Math.min(...rim.map(p=>p.z)),z1=Math.max(...rim.map(p=>p.z));
  const covers=(x,z,w,d)=>x<x1+48&&x+w>x0-48&&z<z1+48&&z+d>z0-48;
  function margin(x,z){
    let hit=false,edge=Infinity;
    for(let i=1;i<rim.length;i++){
      const a=rim[i-1],b=rim[i],u=b.x-a.x,v=b.z-a.z;
      if((a.z>z)!==(b.z>z)&&x<a.x+(z-a.z)*u/v)hit=!hit;
      const t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v||1)));
      edge=Math.min(edge,Math.hypot(x-a.x-t*u,z-a.z-t*v));
    }
    return hit?0:edge;
  }
  return {
    intersects:(x,z,w)=>covers(x,z,w,w),
    spacing:(x,z,w,d)=>covers(x,z,w,d)?16:256,
    sample:base=>(x,z,edge)=>{
      const h=base(x,z,edge);
      if(!covers(x,z,0,0))return h;
      const d=margin(x,z);
      return d>45?h:Math.min(h,2.47+Math.max(0,d-12)/33*Math.max(0,h-2.47));
    }
  };
}

export function shodoPorts(T,{scene,readPack,decode,loadSurface,packs=SHODO_GLB}){
  const dry=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const night=dry.clone(),grain=loadSurface();
  dry.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,grain);
    shader.vertexShader='varying vec3 portLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nportLocal=position;');
    shader.fragmentShader='uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 portLocal;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(marineReady>.5){
        vec3 n=abs(normalize(cross(dFdx(portLocal),dFdy(portLocal))));
        vec2 uv=n.y>.6?portLocal.xz:n.x>n.z?portLocal.zy:portLocal.xy;
        vec2 cell=n.y>.6?vec2(.52,.02):vec2(.02);
        vec3 grainTone=texture2D(marineAtlas,cell+.46*abs(fract(uv/13.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((grainTone-.66)*.47,vec3(-.16),vec3(.12));
      }`);
  };
  const queue=new Set(),failed=new Set();
  let site,model,terrain,done=false;
  function remove(root){
    root?.removeFromParent();
    root?.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      if(o.material!==dry&&o.material!==night)o.material?.dispose();
    });
  }
  function clear(){
    remove(model);model=null;
    if(terrain&&scene.userData.coastalLand===terrain)terrain.refine?.(null);
    terrain=null;
  }
  async function install(key,point){
    queue.add(key);
    try{
      const root=await decode(packs[key],readPack);
      if(done||site!==key){remove(root);return;}
      root.traverse(o=>{
        if(!o.isMesh)return;
        o.material.dispose();
        o.material=o.name==='Lanterns'?night:dry;
        o.castShadow=o.receiveShadow=true;
        if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();
      });
      root.name='Island ferry landing · '+key;
      root.position.set(point.x,0,point.z);
      scene.add(root);model=root;
    }catch(e){failed.add(key);console.warn('Island ferry landing unavailable',key,e);}
    finally{queue.delete(key);}
  }
  return {
    update(active,camera,day,project){
      if(done)return false;
      let next,point,best=Infinity;
      if(active)for(const [key,face] of Object.entries(shodoFaces)){
        const p=project(...face[0]),d=Math.hypot(camera.x-p.x,camera.z-p.z);
        if(d<best&&d<(key===site?4050:3500)){best=d;next=key;point=p;}
      }
      if(site!==next){clear();site=next;}
      if(!site)return false;
      if(!model&&!queue.has(site)&&!failed.has(site))install(site,point);
      const coast=scene.userData.coastalLand;
      if(model&&coast&&coast!==terrain){
        coast.refine?.(apronDetail(site,project));terrain=coast;
      }
      night.emissive.setRGB(1-day,.76*(1-day),.48*(1-day));
      return queue.has(site);
    },
    dispose(){done=true;clear();dry.dispose();night.dispose();}
  };
}
