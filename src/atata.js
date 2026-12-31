// Fictional landing activity. No real-time vessel or fish-stock data.
import {shadeCrown} from './tree-crowns.js';
export async function atata(T,{scene,readPack,decode}){
  const island=await decode(ATATA_GLB,readPack);
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lights=paint.clone(),canopy=shadeCrown(paint.clone());
  const parts=new Map();
  island.traverse(o=>{
    if(!o.isMesh)return;
    o.material.dispose();
    parts.set(o.name,o);
    o.material=o.name==='Lamps'?lights:o.name==='Trees'?canopy:paint;
    o.castShadow=!['Ridges','Trestles','Oysters','FishPens'].includes(o.name);
    o.receiveShadow=true;
    if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();
  });
  scene.add(island);
  let terrain;
  function releaseTerrain(){
    if(terrain&&terrain===scene.userData.coastalLand)terrain.refine?.(null);
    terrain=null;
  }
  function lowGround(project){
    // Only lower the renderer under our DEM mesh. Do not change the shared
    // collision rings, terrain sampler or depth checks.
    const a=project(132.2915,34.2011),b=project(132.321,34.1839);
    return {
      intersects:(x,z,w)=>x<b.x&&x+w>a.x&&z<b.z&&z+w>a.z,
      spacing:()=>256,
      sample:base=>(x,z,edge)=>x>a.x&&x<b.x&&z>a.z&&z<b.z?.59:base(x,z,edge)
    };
  }
  return {
    draw(s,t=0){
      island.visible=!!s;
      if(!s){releaseTerrain();return;}
      const center=s.projection(132.308349609375,34.19817309627724);
      const ship=s.projection(s.lon,s.lat),near=Math.hypot(ship.x-center.x,ship.z-center.z);
      island.position.set(center.x,-(s.offset||0),center.z);
      const layer=scene.userData.coastalLand;
      if(layer&&terrain!==layer){
        layer.refine?.(lowGround(s.projection));
        terrain=layer;
      }
      const jst=new Date((s.epoch||0)+(t+32400)*1000),month=jst.getUTCMonth()+1,day=jst.getUTCDate(),hour=jst.getUTCHours();
      const season=month===11&&day>=24||month===12||month<=2;
      const peak=month===12&&day>=28;
      const lit=1-(s.day??1);
      lights.emissive.setRGB(1.6*lit,1.19*lit,.63*lit);
      for(const [name,o] of parts){
        const floats=['FishPens','Pond','Oysters','Trestles','Skiffs','Fishers'].includes(name);
        if(floats)o.position.y=(s.offset||0)+.085*Math.sin(t*1.21);
        if(name==='Fishers')o.visible=hour>=10&&hour<13;
        if(name==='Dispatch')o.visible=season;
        if(name==='YearEnd')o.visible=peak;
        if(name==='Crew'){
          o.visible=season&&hour>=6&&hour<18;
          const u=Math.sin(t*.58);o.position.x=1.27*u;o.position.z=-5.2*u;
          o.position.y=.048*Math.cos(9*t);
        }
        if(name==='Trees'||name==='Village')o.visible=near<7300;
      }
    },
    dispose(){
      releaseTerrain();island.removeFromParent();
      for(const o of parts.values())o.geometry.dispose();
      paint.dispose();lights.dispose();canopy.dispose();
    }
  };
}
