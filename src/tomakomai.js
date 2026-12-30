import {offset,rad} from './north-voyage.js';

// Blender meshes are relative to each berth's fender face. Geometry is never
// baked at kilometre offsets, so the cleats stay aligned with the line targets.
const west={
  West1:[141.6324377,42.6369028,250.5],
  West2:[141.6352701,42.6374079,244],
  West3:[141.6375446,42.6380551,237]
};
const east={
  Shubun:[141.8190336,42.6100379,34],
  Central2:[141.78198297,42.60883613,16.5],
  Central3:[141.78312824,42.61168167,16.5]
};
// Generic industrial silhouettes positioned separately from the ferry ramps.
const industrial={
  storage:[141.6414070,42.6331378,110.626],
  oil:[141.6481018,42.6356005,67.655],
  refining:[141.6536808,42.6347165,67.655],
  thermal:[141.6602898,42.6385682,67.655],
  chemical:[141.6701603,42.6406518,69.946],
  chemstore:[141.6759968,42.6443768,67.655],
  auto:[141.6847515,42.6445031,68.801],
  paper:[141.7151356,42.6339587,96.303],
  wood:[141.6633797,42.6530888,67.655],
  grain:[141.6613197,42.6498693,67.082],
  chips:[141.6938496,42.6501218,67.082],
  metals:[141.6426086,42.6462077,67.082],
  energy:[141.8052578,42.6117276,110.626],
  coal:[141.8020821,42.6071162,108.908]
};
export function tomakomai(T,{scene,decode,readPack}){
  const kits=[{faces:west,load:()=>decode(TOMAWEST_GLB,readPack)},
    {faces:east,load:()=>decode(TOMAEAST_GLB,readPack)}];
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lamps=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  let closed=false;
  function drop(root){
    if(!root)return;
    scene.remove(root);
    root.traverse(o=>{
      if(o.isMesh){
        o.geometry.dispose();
        if(o.material!==paint&&o.material!==lamps)o.material.dispose();
      }
    });
  }
  async function fetchSite(kit){
    kit.pending=true;
    let root;
    try{
      root=await kit.load();
      if(closed||!kit.near){drop(root);return;}
      root.visible=false;
      root.traverse(o=>{
        if(!o.isMesh)return;
        const [key,site]=o.name.split('_');
        if(!kit.faces[key])throw new Error('Unknown pier '+key);
        o.material.dispose();
        o.material=o.name.endsWith('_Lamps')?lamps:paint;
        o.castShadow=o.receiveShadow=true;
        const position=industrial[site];
        if(position)o.userData.site={lon:position[0],lat:position[1]};
        o.rotation.y=(90-(position||kit.faces[key])[2])*rad;
        o.userData.berth=key;
      });
      kit.model=root;
      scene.add(root);
    }catch(error){
      drop(root);kit.retry=Date.now()+30000;
      if(!closed)console.warn('Tomakomai scenery',error);
    }finally{kit.pending=false;}
  }
  return {
    draw(s,time){
      if(closed)return;
      for(const kit of kits){
        const positions={};
        let distance=Infinity;
        if(s.region==='jp')for(const [key,[lon,lat]] of Object.entries(kit.faces)){
          const q=positions[key]=offset(s,{lon,lat});
          distance=Math.min(distance,q.d);
        }
        // The two ports are only 12 km apart. In the overlapping region
        // avoid loading the other port when alongside the near one.
        kit.near=distance<14000&&!(distance>9500&&kits.some(other=>
          other!==kit&&Object.values(other.faces).some(([lon,lat])=>offset(s,{lon,lat}).d<4500)));
        if(!kit.near){
          if(kit.model)kit.model.visible=false;
          if(distance>15500&&kit.model){drop(kit.model);kit.model=null;}
        }else if(kit.model){
          kit.model.visible=true;
          kit.model.traverse(o=>{
            if(!o.isMesh)return;
            const q=o.userData.site?offset(s,o.userData.site):positions[o.userData.berth];
            o.position.set(q.x,0,q.z);
            o.visible=q.d<14000&&(!o.name.endsWith('_Fine')||q.d<3200);
          });
        }else if(!kit.pending&&(!kit.retry||Date.now()>=kit.retry))fetchSite(kit);
      }
    },
    dispose(){
      closed=true;
      for(const kit of kits){drop(kit.model);kit.model=null;}
      paint.dispose();lamps.dispose();
    }
  };
}
