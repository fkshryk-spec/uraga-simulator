import {offset,rad} from './north-voyage.js';

// Coordinates are the centres of fender faces. X along the quay, +Z inland.
// Separate local systems keep the berth hardware registered to postXs().
const sites={
  Irie4:[140.9764659,42.3268874,359.5],
  Irie3:[140.9771419,42.3268398,167],
  IrieBase:[140.9759939,42.3246426,.6],
  Central:[140.9726572,42.3256817,190],
  Shuku:[140.9442043,42.346857,83],
  Saki:[140.9304285,42.3657104,297.6],
  West1:[140.9647822,42.336183,201],
  West2:[140.9674215,42.3341209,200.5],
  West3:[140.9706187,42.3332327,200],
  Bridge:[140.9500837,42.3528989,7],
  Bay:[140.9655762,42.3423053,90]
};
const center={lon:140.9655762,lat:42.3423053};

function release(group){
  if(!group)return;
  group.removeFromParent();
  const materials=new Set();
  group.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.dispose();
    materials.add(o.material);
  });
  for(const m of materials)m.dispose();
}

export function muroran(T,{scene,decode,readPack}){
  let world,parts=[],loading=false,dead=false,request=0,retry=0,lights;
  function unload(){
    if(loading){request++;loading=false;}
    release(world);
    world=null;
    parts=[];
    lights=null;
  }
  async function load(){
    const token=++request;
    loading=true;
    try{
      const group=await decode(MURORAN_GLB,readPack);
      if(dead||token!==request){release(group);return;}
      world=group;
      group.visible=false;
      const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      lights=paint.clone();
      group.traverse(o=>{
        if(!o.isMesh)return;
        const [key,layer]=o.name.split('_');
        const [lon,lat,bearing]=sites[key];
        o.rotation.y=(90-bearing)*rad;
        o.material.dispose();
        o.material=(layer==='Lights'||layer==='Windows')?lights:paint;
        if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();
        o.castShadow=layer==='Buildings'||layer==='PBB';
        o.receiveShadow=true;
        parts.push({o,lon,lat,range:layer==='Near'?2700:layer==='Lights'?8000:15000});
      });
      scene.add(group);
    }catch(e){
      if(token!==request||dead)return;
      unload();
      retry=Date.now()+30000;
      console.warn('Muroran waterfront',e);
    }finally{
      if(token===request)loading=false;
    }
  }
  return {
    draw(s,time){
      if(dead)return;
      const d=s?offset(s,center).d:Infinity;
      if(!(d<14000)){if(loading||world)unload();return;}
      if(!world){if(!loading&&Date.now()>=retry)void load();return;}
      world.visible=true;
      const night=1-(s.day??1);
      lights.emissive.setRGB(1.9*night,1.55*night,.89*night);
      for(const p of parts){
        const v=offset(s,p);
        p.o.visible=v.d<p.range;
        if(p.o.visible)p.o.position.set(v.x,0,v.z);
      }
    },
    dispose(){dead=true;unload();}
  };
}
