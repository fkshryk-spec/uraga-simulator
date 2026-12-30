import {iseSites,ferryYard} from './ise-sites.js';

// Shared atlas, separate lazy packs. A crossing can leave the loading radius
// before an earlier decode returns. Never attach its apron in the next area.
export function isePorts(T,{scene,readPack,decode,loadSurface,packs=ISE_GLB}){
  const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const light=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const grain=loadSurface();
  finish.onBeforeCompile=s=>{
    Object.assign(s.uniforms,grain);
    s.vertexShader='varying vec3 apronPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\napronPoint=position;');
    s.fragmentShader='uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 apronPoint;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(marineReady>.5){
        vec3 n=abs(normalize(cross(dFdx(apronPoint),dFdy(apronPoint))));
        vec2 cell=n.y>.6?vec2(.52,.02):vec2(.02);
        vec2 p=n.y>.6?apronPoint.xz:vec2(n.x>n.z?apronPoint.z:apronPoint.x,apronPoint.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(p/18.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.66)*.5,vec3(-.19),vec3(.14));
      }`);
  };
  let site,yard,terrain,model,disposed=false;
  const pending=new Set(),failed=new Set();
  function remove(root){
    if(!root)return;
    root.removeFromParent();
    root.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      if(o.material!==finish&&o.material!==light)o.material.dispose();
    });
  }
  function clear(){
    remove(model);model=null;
    if(terrain&&terrain===scene.userData.coastalLand)terrain.refine?.(null);
    terrain=null;
  }
  async function load(wanted){
    const key=wanted.name;
    pending.add(key);
    try{
      const root=await decode(packs[key],readPack);
      if(disposed||wanted!==site){remove(root);return;}
      root.traverse(o=>{
        if(!o.isMesh)return;
        o.material.dispose();
        o.material=o.name==='Lamps'?light:finish;
        o.layers.enable(12);
        o.castShadow=o.receiveShadow=true;
        if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();
      });
      root.name=key+' ferry landing (estimated)';
      root.rotation.y=-yard.angle;
      root.position.set(yard.x,0,yard.z);
      scene.add(root);
      model=root;
    }catch(e){failed.add(key);console.warn('Ferry landing',key,e);}
    finally{pending.delete(key);}
  }
  return {
    update(active,camera,day,project){
      if(disposed)return false;
      let next;
      if(active)for(const p of iseSites){
        const q=project(p.lon,p.lat);
        if(Math.hypot(camera.x-q.x,camera.z-q.z)<(site===p?6300:5150)){next=p;break;}
      }
      if(next!==site){
        clear();site=next;
        if(site)yard=ferryYard(site,project);
      }
      if(!site)return false;
      if(!model&&!pending.has(site.name)&&!failed.has(site.name))load(site);
      const land=scene.userData.coastalLand;
      if(model&&land&&terrain!==land){
        land.refine?.(yard);
        terrain=land;
      }
      light.emissive.setRGB(1-day,.78*(1-day),.49*(1-day));
      return pending.has(site.name);
    },
    dispose(){disposed=true;clear();finish.dispose();light.dispose();}
  };
}
